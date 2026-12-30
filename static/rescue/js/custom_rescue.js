// ============================================
// 自救模块：用户自定义内容添加流程
// 弹窗步骤：选择来源(推荐压缩包/自定义) → 输入名称 → 逐张编辑卡片 → 完成自动排版
// 依赖 self_rescue.js（loadCustomData / isLoggedIn / findCustomFolder / openFolder）
// ============================================

const CustomAdd = {
    context: null,      // {type:'module'} | {type:'folder', moduleKey} | {type:'folder', customModuleId}
    folderId: null,     // 完成后创建的文件夹 id
    draftName: '',      // 暂存名称（未点完成前不落库）
    draftEntries: [],   // 暂存的卡片列表 [{text, image}]
    entryIndex: 0,      // 当前编辑第几张（0-based）
    _pendingImage: '',  // 当前编辑中的压缩后图片 dataURL

    // 打开添加弹窗（ctxStr: 'module' | 'folder:森林key' | 'folder:cm:模块id'）
    open(ctxStr) {
        if (!isLoggedIn()) {
            if (confirm('请先登录后再添加自定义内容，是否前往登录？')) {
                window.location.href = '/login/';
            }
            return;
        }
        if (ctxStr === 'module') {
            this.context = { type: 'module' };
        } else if (ctxStr.startsWith('folder:cm:')) {
            this.context = { type: 'folder', customModuleId: ctxStr.replace('folder:cm:', '') };
        } else if (ctxStr.startsWith('folder:')) {
            this.context = { type: 'folder', moduleKey: ctxStr.replace('folder:', '') };
        } else {
            return;
        }
        this.folderId = null;
        this.draftName = '';
        this.draftEntries = [];
        this.entryIndex = 0;
        this._pendingImage = '';
        this.renderChoose();
    },

    close() {
        document.getElementById('customOverlay').classList.remove('active');
    },

    showModal() {
        document.getElementById('customOverlay').classList.add('active');
    },

    // 第一步：选择来源
    renderChoose() {
        const isModule = this.context.type === 'module';
        const body = document.getElementById('customModalBody');
        body.innerHTML = `
<h3>${isModule ? '添加自定义模块' : '添加离线内容'}</h3>
<button class="custom-option" onclick="CustomAdd.showRecommended()">
    <span class="opt-icon">📦</span>
    <span><div class="opt-title">官方内容库 · 下载</div><div class="opt-desc">通用随身技能 + 场景包，搜索后按需勾选，存到账户</div></span>
</button>
<button class="custom-option" onclick="CustomAdd.renderName()">
    <span class="opt-icon">✏️</span>
    <span><div class="opt-title">自定义添加</div><div class="opt-desc">自己上传图片和文字，制作专属图鉴</div></span>
</button>`;
        this.showModal();
    },

    // 打开「官方内容库」：官方推荐（通用随身 + 场景包，按单元勾选下载到账户）
    showRecommended() {
        this.close();
        if (typeof OfficialCatalog !== 'undefined') {
            OfficialCatalog.openStore({ mode: 'lite' });
        } else {
            alert('官方内容库加载中，请稍后重试');
        }
    },

    // 收集当前已有的「文件夹名」用于重名检测
    // 创建自定义模块时一定同时建同名文件夹，因此只比对文件夹名即可覆盖模块同名，
    // 且不会被残留的空模块名（界面看不到、曾导致误报重名）干扰
    existingNames() {
        const names = new Set();
        const cd = (typeof customData !== 'undefined' && customData) || {};
        (cd.modules || []).forEach(m => {
            (m.folders || []).forEach(f => {
                if (f && f.name) names.add(String(f.name).trim().toLowerCase());
            });
        });
        Object.keys(cd.folders_by_key || {}).forEach(k => {
            (cd.folders_by_key[k] || []).forEach(f => {
                if (f && f.name) names.add(String(f.name).trim().toLowerCase());
            });
        });
        return names;
    },

    // 名称输入实时检测重名
    checkName() {
        const input = document.getElementById('customNameInput');
        const tip = document.getElementById('nameCheck');
        const nextBtn = document.getElementById('nameNextBtn');
        if (!input || !tip || !nextBtn) return false;
        const name = input.value.trim();
        if (!name) {
            tip.className = 'name-check';
            tip.textContent = '';
            nextBtn.disabled = true;
            return false;
        }
        const dup = this.existingNames().has(name.toLowerCase());
        if (dup) {
            tip.className = 'name-check dup';
            tip.textContent = '⚠️ 已存在同名模块 / 文件夹「' + name + '」，请换一个名字，避免内容混在一起';
            nextBtn.disabled = true;
            return false;
        }
        tip.className = 'name-check ok';
        tip.textContent = '✓ 名称可用';
        nextBtn.disabled = false;
        return true;
    },

    // 第二步：输入名称（仅暂存，不落库）
    renderName() {
        const isModule = this.context.type === 'module';
        const body = document.getElementById('customModalBody');
        body.innerHTML = `
<h3>给${isModule ? '这个模块' : '这个文件夹'}取个名字</h3>
<input class="custom-input" id="customNameInput" maxlength="50" placeholder="请输入名称，例如：家庭急救手册"
       value="${(this.draftName || '').replace(/"/g, '&quot;')}" oninput="CustomAdd.checkName()">
<div class="name-check" id="nameCheck"></div>
<div class="custom-actions">
    <button class="c-btn c-btn-ghost" onclick="CustomAdd.renderChoose()">上一步</button>
    <button class="c-btn c-btn-primary" id="nameNextBtn" onclick="CustomAdd.submitName()">下一步</button>
</div>`;
        this.showModal();
        setTimeout(() => {
            const el = document.getElementById('customNameInput');
            if (el) { el.focus(); this.checkName(); }
        }, 100);
    },

    // 提交名称 → 暂存并进入卡片编辑（不创建数据库记录）
    submitName() {
        const name = document.getElementById('customNameInput').value.trim();
        if (!name) {
            alert('名称不能为空');
            return;
        }
        if (this.existingNames().has(name.toLowerCase())) {
            alert('已存在同名模块 / 文件夹「' + name + '」，请换一个名字');
            this.checkName();
            return;
        }
        const nameChanged = name !== this.draftName;
        this.draftName = name;
        if (nameChanged) {
            this.draftEntries = [];
            this.entryIndex = 0;
        }
        this._pendingImage = '';
        this.renderEntry();
    },

    // 暂存当前正在编辑的卡片到草稿（返回 / 下一张 / 完成前调用）
    stashCurrent() {
        const ta = document.getElementById('entryText');
        const text = ta ? ta.value.trim() : '';
        const image = this._pendingImage || '';
        if (!text && !image) {
            alert('图片和文字至少填一项');
            return false;
        }
        this.draftEntries[this.entryIndex] = { text, image };
        return true;
    },

    // 第三步：逐张编辑卡片（可上一页返回修改）
    renderEntry() {
        const body = document.getElementById('customModalBody');
        const draft = this.draftEntries[this.entryIndex] || { text: '', image: '' };
        this._pendingImage = draft.image || '';
        const safeText = (typeof escapeHtml === 'function') ? escapeHtml(draft.text || '') : (draft.text || '');
        body.innerHTML = `
<h3>添加第 ${this.entryIndex + 1} 张卡片</h3>
<div class="entry-step-info">按顺序制作图鉴内容，每张卡片可上传图片、填写文字（至少填一项）</div>
<input type="file" accept="image/*" id="entryImgInput" style="display:none;" onchange="CustomAdd.onPickImage(this)">
<button class="entry-img-btn" onclick="document.getElementById('entryImgInput').click()">📷 上传图片（可选）</button>
<img class="entry-preview" id="entryPreview" alt="预览" style="${draft.image ? 'display:block;' : ''}" ${draft.image ? 'src="' + draft.image + '"' : ''}>
<textarea class="entry-textarea" id="entryText" placeholder="填写这段内容（可选），例如：识别特征、分布位置、注意事项…">${safeText}</textarea>
<div class="entry-tip">图片和文字至少填一项 · 可点「上一页」返回修改</div>
<div class="custom-actions">
    <button class="c-btn c-btn-ghost" onclick="CustomAdd.prevEntry()">← 上一页</button>
    <button class="c-btn c-btn-ghost" onclick="CustomAdd.nextEntry()">下一张</button>
    <button class="c-btn c-btn-primary" onclick="CustomAdd.finishAll()">完成</button>
</div>`;
        this.showModal();
        setTimeout(() => document.getElementById('entryText').focus(), 100);
    },

    // 上一页：第一张回名称页（改名字），其余回上一张（改内容）
    prevEntry() {
        if (this.entryIndex > 0) {
            if (!this.stashCurrent()) return;
            this.entryIndex -= 1;
            this.renderEntry();
        } else {
            // 第一张返回改名字：静默暂存已有内容，允许空内容返回
            const ta = document.getElementById('entryText');
            const text = ta ? ta.value.trim() : '';
            const image = this._pendingImage || '';
            if (text || image) this.draftEntries[0] = { text, image };
            else delete this.draftEntries[0];
            this._pendingImage = '';
            this.renderName();
        }
    },

    // 下一张：暂存当前并进入新一张
    nextEntry() {
        if (!this.stashCurrent()) return;
        this.entryIndex += 1;
        this.renderEntry();
    },

    backToChoose() {
        this._pendingImage = '';
        this.renderChoose();
    },

    // 选择图片并压缩到 800px 内
    onPickImage(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        compressImageFile(file, dataUrl => {
            const preview = document.getElementById('entryPreview');
            if (preview) { preview.src = dataUrl; preview.style.display = 'block'; }
            this._pendingImage = dataUrl;
        });
    },

    // 完成：一次性落库（此时才真正创建模块/文件夹并写入全部卡片）
    finishAll() {
        if (!this.stashCurrent()) return;
        const entries = this.draftEntries.filter(x => x && (x.text || x.image));
        if (!entries.length) {
            alert('至少填写一张卡片内容');
            return;
        }
        const name = this.draftName;
        const btn = document.querySelector('#customModalBody .c-btn-primary');
        if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }

        // 先创建模块/文件夹，拿到 folderId 后逐张写入卡片
        let p;
        if (this.context.type === 'module') {
            const fd = new FormData();
            fd.append('name', name);
            p = fetch('/api/custom/module/create/', { method: 'POST', body: fd })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') throw new Error(res.error || '创建模块失败');
                    const fd2 = new FormData();
                    fd2.append('name', name);
                    fd2.append('custom_module_id', String(res.id));
                    return fetch('/api/custom/folder/create/', { method: 'POST', body: fd2 });
                })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') throw new Error(res.error || '创建文件夹失败');
                    return res.id;
                });
        } else {
            const fd = new FormData();
            fd.append('name', name);
            if (this.context.moduleKey) fd.append('module_key', this.context.moduleKey);
            if (this.context.customModuleId) fd.append('custom_module_id', this.context.customModuleId);
            p = fetch('/api/custom/folder/create/', { method: 'POST', body: fd })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') throw new Error(res.error || '创建文件夹失败');
                    return res.id;
                });
        }

        p.then(folderId => {
            this.folderId = folderId;
            // 串行写入每张卡片
            return entries.reduce((chain, e) => chain.then(() => {
                const fd = new FormData();
                fd.append('folder_id', String(folderId));
                fd.append('text', e.text || '');
                if (e.image) fd.append('image', e.image);
                return fetch('/api/custom/entry/add/', { method: 'POST', body: fd })
                    .then(r => r.json())
                    .then(res => {
                        if (res.status !== 'ok') throw new Error(res.error || '保存卡片失败');
                    });
            }), Promise.resolve()).then(() => folderId);
        })
        .then(() => {
            this.close();
            loadCustomData(() => {
                // 完成后切到「自定义」面板，文件夹以文件夹形式出现
                if (typeof switchMainTab === 'function') switchMainTab('custom');
                this.draftName = '';
                this.draftEntries = [];
                this.entryIndex = 0;
                this._pendingImage = '';
                this.folderId = null;
            });
        })
        .catch(e => {
            if (btn) { btn.disabled = false; btn.textContent = '完成'; }
            alert(e.message || '保存失败，请重试');
        });
    },

    // 直接打开自定义文件夹弹窗（不依赖 DOM 元素）
    openFolderByData(hit) {
        let contentArea = document.getElementById('folderContent');
        let modalOverlay = document.getElementById('modalOverlay');
        if (!contentArea) {
            contentArea = document.createElement('div');
            contentArea.id = 'folderContent';
            contentArea.className = 'folder-content-area';
            document.body.appendChild(contentArea);
            modalOverlay = document.createElement('div');
            modalOverlay.id = 'modalOverlay';
            modalOverlay.className = 'modal-overlay';
            modalOverlay.onclick = closeModal;
            document.body.appendChild(modalOverlay);
        }
        const f = hit.folder;
        const bodyHtml = (typeof customFolderBody === 'function')
            ? customFolderBody(f)
            : renderCustomFolderContent(f);
        contentArea.innerHTML = `
<button class="close-modal" onclick="closeModal()">✕</button>
<h4>${f.icon || '📁'} ${f.name}</h4>
<div style="line-height:1.8;">${bodyHtml}</div>`;
        contentArea.classList.add('active');
        modalOverlay.classList.add('active');
    },

    // 删除自定义模块
    removeModule(id) {
        if (!confirm('确定删除该自定义模块及其全部内容吗？')) return;
        const fd = new FormData();
        fd.append('type', 'module');
        fd.append('id', String(id));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status === 'ok') {
                    dropLocalFolderOrModule('module', id);
                    loadCustomData();
                } else alert(res.error || '删除失败');
            });
    },

    // 删除自定义文件夹
    removeFolder(id) {
        if (!confirm('确定删除该自定义文件夹吗？')) return;
        const fd = new FormData();
        fd.append('type', 'folder');
        fd.append('id', String(id));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status === 'ok') {
                    dropLocalFolderOrModule('folder', id);
                    closeModal();
                    loadCustomData();
                } else alert(res.error || '删除失败');
            });
    },
};

// 立即从本地 customData 移除被删项，避免异步刷新延迟导致重名检测仍报旧名字
function dropLocalFolderOrModule(type, id) {
    if (typeof customData === 'undefined' || !customData) return;
    const sid = String(id);
    if (type === 'module') {
        customData.modules = (customData.modules || []).filter(m => String(m.id) !== sid);
    } else if (type === 'folder') {
        (customData.modules || []).forEach(m => {
            m.folders = (m.folders || []).filter(f => String(f.id) !== sid);
        });
        Object.keys(customData.folders_by_key || {}).forEach(k => {
            customData.folders_by_key[k] = (customData.folders_by_key[k] || []).filter(f => String(f.id) !== sid);
        });
        // 同步移除已变空的自定义模块（后端也会删除）
        customData.modules = (customData.modules || []).filter(m => (m.folders || []).length > 0);
    }
    if (typeof renderMoreTools === 'function') renderMoreTools();
}

// 公共：选择图片并压缩到 800px 内，回调返回 dataURL
function compressImageFile(file, cb) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
        const maxSide = 800;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(url);
        cb(dataUrl);
    };
    img.onerror = () => { URL.revokeObjectURL(url); alert('图片读取失败，请换一张'); };
    img.src = url;
}

// ============================================
// 编辑已完成的自定义文件夹内容：编辑 / 删除 / 追加卡片
// ============================================
const CustomFolderEdit = {
    folderId: null,
    entryId: null,      // null=追加新卡片
    image: '',          // 当前待保存图片 dataURL（'' 表示不变或清除）
    origImage: '',      // 原图地址
    clearImage: false,

    // 打开编辑弹窗（entryId 为 null 表示追加）
    open(folderId, entryId) {
        this.folderId = folderId;
        this.entryId = entryId;
        this.image = '';
        this.clearImage = false;
        let entry = null;
        const hit = findCustomFolder(folderId);
        if (hit && entryId != null) {
            entry = (hit.folder.entries || []).find(e => String(e.id) === String(entryId)) || null;
        }
        this.origImage = entry && entry.image ? entry.image : '';
        const title = entryId != null ? '编辑这张卡片' : '追加一张卡片';
        const previewSrc = this.origImage || '';
        const body = document.getElementById('customModalBody');
        body.innerHTML = `
<h3>${title}</h3>
<input type="file" accept="image/*" id="ceImgInput" style="display:none;" onchange="CustomFolderEdit.onPick(this)">
<button class="entry-img-btn" onclick="document.getElementById('ceImgInput').click()">📷 ${this.origImage ? '更换图片' : '上传图片（可选）'}</button>
${this.origImage ? '<button class="ce-op del" style="margin-left:8px;" onclick="CustomFolderEdit.removePic()">移除图片</button>' : ''}
<img class="entry-preview" id="cePreview" alt="预览" style="${previewSrc ? 'display:block;' : ''}" ${previewSrc ? 'src="' + previewSrc + '"' : ''}>
<textarea class="entry-textarea" id="ceText" placeholder="填写这段内容（图片和文字至少保留一项）">${entry && entry.text ? escapeHtml(entry.text) : ''}</textarea>
<div class="entry-tip">图片和文字至少保留一项</div>
<div class="custom-actions">
    <button class="c-btn c-btn-ghost" onclick="CustomAdd.close()">取消</button>
    <button class="c-btn c-btn-primary" onclick="CustomFolderEdit.save()">保存</button>
</div>`;
        document.getElementById('customOverlay').classList.add('active');
        setTimeout(() => document.getElementById('ceText').focus(), 100);
    },

    onPick(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        compressImageFile(file, dataUrl => {
            this.image = dataUrl;
            this.clearImage = false;
            const preview = document.getElementById('cePreview');
            if (preview) { preview.src = dataUrl; preview.style.display = 'block'; }
        });
    },

    removePic() {
        this.image = '';
        this.clearImage = true;
        const preview = document.getElementById('cePreview');
        if (preview) { preview.style.display = 'none'; preview.removeAttribute('src'); }
    },

    save() {
        const text = (document.getElementById('ceText').value || '').trim();
        const img = this.image;
        const hasImage = img || (this.origImage && !this.clearImage);
        if (!text && !hasImage) { alert('图片和文字至少保留一项'); return; }

        const url = this.entryId != null ? '/api/custom/entry/edit/' : '/api/custom/entry/add/';
        const fd = new FormData();
        if (this.entryId != null) {
            fd.append('id', String(this.entryId));
            fd.append('text', text);
            if (img) fd.append('image', img);
            else if (this.clearImage) fd.append('clear_image', '1');
        } else {
            fd.append('folder_id', String(this.folderId));
            fd.append('text', text);
            if (img) fd.append('image', img);
        }
        const btn = document.querySelector('#customModalBody .c-btn-primary');
        if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
        fetch(url, { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') throw new Error(res.error || '保存失败');
                CustomAdd.close();
                const folderId = this.folderId;
                loadCustomData(() => {
                    const hit = findCustomFolder(folderId);
                    if (hit) CustomAdd.openFolderByData(hit);
                });
            })
            .catch(e => {
                if (btn) { btn.disabled = false; btn.textContent = '保存'; }
                alert(e.message || '保存失败，请重试');
            });
    },

    removeEntry(folderId, entryId) {
        if (!confirm('确定删除这张卡片吗？')) return;
        const fd = new FormData();
        fd.append('type', 'entry');
        fd.append('id', String(entryId));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') { alert(res.error || '删除失败'); return; }
                loadCustomData(() => {
                    const hit = findCustomFolder(folderId);
                    if (hit) CustomAdd.openFolderByData(hit);
                });
            })
            .catch(() => alert('网络错误，请重试'));
    },
};

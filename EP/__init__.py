"""EP 项目初始化

数据库驱动选择：
- 优先使用官方 mysqlclient（Django 官方支持，Django 5.x 要求 >= 1.4.3）
- 若环境中未安装 mysqlclient，则回退使用 pymysql 模拟 MySQLdb
"""
import importlib.util

if importlib.util.find_spec("MySQLdb") is None:
    import pymysql

    pymysql.install_as_MySQLdb()

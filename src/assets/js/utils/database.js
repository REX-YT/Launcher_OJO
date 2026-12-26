/**
 * @author Luuxis
 * @license CC-BY-NC 4.0 - https://creativecommons.org/licenses/by-nc/4.0
 */

const { NodeBDD, DataType } = require('node-bdd');
const nodedatabase = new NodeBDD()
const { ipcRenderer } = require('electron')

let dev = process.env.NODE_ENV === 'dev';

// Una sola conexión por tabla: la librería abre una nueva en cada inicialización y no la cierra
const tables = new Map();

class database {
    async creatDatabase(tableName, tableConfig) {
        return await nodedatabase.intilize({
            databaseName: 'Databases',
            fileType: 'db',
            tableName: tableName,
            path: `${await ipcRenderer.invoke('path-user-data')}${dev ? '../..' : '/databases'}`,
            tableColumns: tableConfig,
        });
    }

    async getDatabase(tableName) {
        if (!tables.has(tableName)) {
            const table = this.creatDatabase(tableName, {
                json_data: DataType.TEXT.TEXT,
            });
            tables.set(tableName, table);
            table.catch(() => tables.delete(tableName));
        }
        return await tables.get(tableName);
    }

    async createData(tableName, data) {
        let table = await this.getDatabase(tableName);
        data = await nodedatabase.createData(table, { json_data: JSON.stringify(data) })
        let id = data.id
        data = JSON.parse(data.json_data)
        data.ID = id
        return data
    }

    async readData(tableName, key = 1) {
        let table = await this.getDatabase(tableName);
        let data = await nodedatabase.getDataById(table, key)
        if (data) {
            let id = data.id
            data = JSON.parse(data.json_data)
            data.ID = id
        }
        return data ? data : undefined
    }

    async readAllData(tableName) {
        let table = await this.getDatabase(tableName);
        let data = await nodedatabase.getAllData(table)
        return data.map(info => {
            let id = info.id
            info = JSON.parse(info.json_data)
            info.ID = id
            return info
        })
    }

    async updateData(tableName, data, key = 1) {
        let table = await this.getDatabase(tableName);
        // La librería mete el valor entre comillas simples sin escaparlo
        await nodedatabase.updateData(table, { json_data: JSON.stringify(data).replace(/'/g, "''") }, key)
    }

    async deleteData(tableName, key = 1) {
        let table = await this.getDatabase(tableName);
        await nodedatabase.deleteData(table, key)
    }

    // deleteData borra un solo registro (el 1 por defecto); esto vacía la tabla
    async deleteAllData(tableName) {
        let table = await this.getDatabase(tableName);
        await nodedatabase.deleteAllData(table)
    }
}

export default database;
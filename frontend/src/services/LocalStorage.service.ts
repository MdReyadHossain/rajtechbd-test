class LocalStorageService {
    saveData(name: string, value: string) {
        if (!name) return;
        localStorage.setItem(name, value);
    }
    getData(name: string) {
        if (!name) return null;
        localStorage.getItem(name);
    }
    removeData(name: string) {
        localStorage.removeItem(name);
    }
}

export default new LocalStorageService();

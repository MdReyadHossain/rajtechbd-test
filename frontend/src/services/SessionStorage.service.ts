class SessionStorageService {
    saveData(name: string, value: string) {
        if (!name) return;
        sessionStorage.setItem(name, value);
    }
    getData(name: string) {
        if (!name) return null;
        sessionStorage.getItem(name);
    }
    removeData(name: string) {
        sessionStorage.removeItem(name);
    }
}

export default new SessionStorageService();

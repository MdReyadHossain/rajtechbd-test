import httpRequestAuth from './api/httpRequestAuth';

class ImageUploadService {
    uploadImage(params: any) {
        return httpRequestAuth.post<any>(import.meta.env.VITE_BACKEND_API_URL + 'image/upload', params);
    }
    uploadDocument(params: any) {
        return httpRequestAuth.post<any>(import.meta.env.VITE_BACKEND_API_URL + 'image/upload/document', params);
    }

    uploadPDF(params: any) {
        return httpRequestAuth.post<any>(import.meta.env.VITE_BACKEND_API_URL + 'image/upload/pdf', params);
    }
}

export default new ImageUploadService();

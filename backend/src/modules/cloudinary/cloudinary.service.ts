import { Inject, Injectable } from '@nestjs/common';
import { v2 } from 'cloudinary';
import { CLOUDINARY_FOLDER_NAME, CLOUDINARY_RESULT_NOT_FOUND, CLOUDINARY_RESULT_OK } from 'src/constants/cloudinaryConstants';
import { RESPONSE_CREATED, RESPONSE_ERROR, RESPONSE_OK } from 'src/constants/coreConstants';
import { IServiceReturn } from 'src/interfaces/core.interface';
import { Readable } from 'stream';

@Injectable()
export class CloudinaryService {
    constructor(
        @Inject('CLOUDINARY') private readonly cloudinary: typeof v2,
    ) { }

    async uploadImage(file: Express.Multer.File): Promise<IServiceReturn<{ url: string } | null>> {
        if (!file.mimetype.startsWith('image/')) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'File should be an image',
                data: null
            };
        }
        const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
            const uploadStream = this.cloudinary.uploader.upload_stream(
                { CLOUDINARY_FOLDER_NAME },
                (error, result) => {
                    if (error || !result) {
                        return reject(error);
                    }
                    resolve(result);
                }
            );

            Readable.from(file.buffer).pipe(uploadStream);
        });

        if (!uploadResult || !uploadResult.secure_url) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'Image upload failed'
            };
        }

        return {
            success: true,
            code: RESPONSE_CREATED,
            message: 'Successfully uploaded image',
            data: { url: uploadResult.secure_url },
        };
    }


    async uploadFile(file: Express.Multer.File): Promise<IServiceReturn<{ url: string } | null>> {
        const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
            const uploadStream = this.cloudinary.uploader.upload_stream(
                { CLOUDINARY_FOLDER_NAME },
                (error, result) => {
                    if (error || !result) {
                        return reject(error);
                    }
                    resolve(result);
                }
            );

            Readable.from(file.buffer).pipe(uploadStream);
        });

        if (!uploadResult || !uploadResult.secure_url) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'Image upload failed',
                data: null
            };
        }

        return {
            success: true,
            code: RESPONSE_CREATED,
            message: 'Successfully uploaded file',
            data: { url: uploadResult.secure_url },
        };
    }

    async uploadFiles(files: Express.Multer.File[]): Promise<IServiceReturn<{ url: string }[]>> {
        const uploadResults = await Promise.all(
            files.map(async (file) => {
                return new Promise<{ secure_url: string }>((resolve, reject) => {
                    const uploadStream = this.cloudinary.uploader.upload_stream(
                        { CLOUDINARY_FOLDER_NAME },
                        (error, result) => {
                            if (error || !result) {
                                return reject(error);
                            }
                            resolve(result);
                        }
                    );

                    Readable.from(file.buffer).pipe(uploadStream);
                });
            })
        );

        const urls = uploadResults.map((result) => ({ url: result.secure_url }));

        return {
            success: true,
            code: RESPONSE_CREATED,
            message: 'Successfully uploaded files',
            data: urls,
        };
    }

    async list(): Promise<IServiceReturn<{ publicId: string; url: string }[]>> {
        const folder = CLOUDINARY_FOLDER_NAME;
        const result = await this.cloudinary.search
            .expression(`folder:${folder}`)
            .max_results(100)
            .execute();

        const files = result.resources.map((res) => ({
            publicId: res.public_id,
            url: res.secure_url,
        }));

        return {
            success: true,
            code: RESPONSE_OK,
            message: 'Files fetched successfully',
            data: files,
        };
    }

    async delete(publicId: string): Promise<IServiceReturn<{ id: string } | null>> {
        const result = await this.cloudinary.uploader.destroy(publicId, {
            invalidate: true,
        });
        console.log(result);


        if (result.result !== CLOUDINARY_RESULT_OK) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: result.result === CLOUDINARY_RESULT_NOT_FOUND ? 'File not found' : 'Delete failed',
                data: null,
            };
        }

        return {
            success: true,
            code: RESPONSE_OK,
            message: 'Deleted successfully',
            data: { id: publicId },
        };
    }
}

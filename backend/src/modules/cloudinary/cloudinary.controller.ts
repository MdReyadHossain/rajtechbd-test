import { Controller, Delete, Get, Logger, Post, Query, Res, UploadedFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express/multer/interceptors';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { Response } from 'express';
import { Public } from 'src/common/public.decorator';
import { RESPONSE_INTERNAL_ERROR } from 'src/constants/coreConstants';
import { ResponseResult } from 'src/utils/responseUtils';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryDto } from './dto/cloudinary.dto';

@Controller('api/bucket')
export class CloudinaryController {
    private readonly logger = new Logger(CloudinaryController.name);
    constructor(private readonly cloudinaryService: CloudinaryService) { }

    @Public()
    @Post('upload/image')
    @ApiConsumes('multipart/form-data')
    @ApiBody(CloudinaryDto.uploadImage())
    @UseInterceptors(FileInterceptor('image'))
    async uploadImage(@UploadedFile() image: Express.Multer.File, @Res() res: Response) {
        try {
            const result = await this.cloudinaryService.uploadImage(image);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in Upload Image:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Post('upload/file')
    @ApiConsumes('multipart/form-data')
    @ApiBody(CloudinaryDto.uploadFile())
    @UseInterceptors(FileInterceptor('file'))
    async uploadFile(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
        try {
            const result = await this.cloudinaryService.uploadFile(file);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in Upload File:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Post('upload/files')
    @ApiConsumes('multipart/form-data')
    @ApiBody(CloudinaryDto.uploadFiles())
    @UseInterceptors(FilesInterceptor('files'))
    async uploadFiles(@UploadedFiles() files: Express.Multer.File[], @Res() res: Response) {
        try {
            const result = await this.cloudinaryService.uploadFiles(files);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in Upload Files:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Get('list')
    async listFiles(@Res() res: Response) {
        try {
            const result = await this.cloudinaryService.list();
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in List Files:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Delete('delete')
    async delete(@Query('publicId') publicId: string, @Res() res: Response) {
        try {
            const result = await this.cloudinaryService.delete(publicId);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in delete:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }
}

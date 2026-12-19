import { Module } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';
import { CloudinaryController } from './cloudinary.controller';
import { ConfigModule } from '@nestjs/config';
import { CloudinaryProvider } from './cloudinary.provider';

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true })],
    controllers: [CloudinaryController],
    providers: [CloudinaryService, CloudinaryProvider],
})
export class CloudinaryModule { }

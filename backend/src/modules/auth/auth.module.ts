import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { AuthRepository } from './auth.repository';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../users/entities/user.entity';
import { MailService } from 'src/services/mail.service';
import { AuthEntity } from './entities/auth.entity';
import { UserRepository } from '../users/users.repository';

@Module({
    imports: [
        TypeOrmModule.forFeature([UserEntity, AuthEntity]),
        ConfigModule.forRoot({ isGlobal: true }),
        JwtModule.register({
            global: true,
            secret: process.env.JWT_SECRET_KEY,
            signOptions: { expiresIn: '1d' },
        }),
    ],
    controllers: [AuthController],
    providers: [AuthService, AuthRepository, UserRepository, MailService],
})

export class AuthModule { }

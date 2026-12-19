import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RESPONSE_ERROR, RESPONSE_OK, RESPONSE_UNAUTHORIZE } from 'src/constants/coreConstants';
import { IServiceReturn } from 'src/interfaces/core.interface';
import { AuthRepository } from './auth.repository';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verifyEmail.dto';
import { NewPasswordDto } from './dto/newPassword.dto';
import { ForgetPasswordDto } from './dto/forgetPassword.dto';
import { MailService } from 'src/services/mail.service';
import { generateUppercaseNumberStr } from 'src/utils/randomString';
import { UserRepository } from '../users/users.repository';
import { generateForgetPasswordEmail } from 'src/utils/emailHelpers';

@Injectable()
export class AuthService {
    constructor(
        private jwtService: JwtService,
        private mailService: MailService,
        private authRepository: AuthRepository,
        private userRepository: UserRepository,
    ) { }

    async getJwtToken(data: any): Promise<string> {
        const tokenData = Object.fromEntries(
            Object.entries(data).map(([key, value]) => [key, String(value)])
        );
        return await this.jwtService.signAsync(tokenData);
    }

    async loginUser(loginDto: LoginDto): Promise<IServiceReturn<{ user: any; token: string } | null>> {
        const user = await this.authRepository.loginUser(loginDto);
        if (!user) {
            return {
                success: false,
                message: 'Incorrect email or password',
                code: RESPONSE_UNAUTHORIZE,
                data: null
            };
        }
        const token = await this.getJwtToken(user);
        const payload = { user, token };
        return {
            success: true,
            code: RESPONSE_OK,
            message: 'Login successful',
            data: payload
        }
    }

    async sendVerificationCode(dto: ForgetPasswordDto) {
        const user = await this.userRepository.getUserByEmail(dto.email);
        if (!user) {
            return {
                success: false,
                message: 'User not found by this email.',
                code: RESPONSE_ERROR
            };
        }
        const code = generateUppercaseNumberStr(6);
        await this.authRepository.setVerificationCode(code, user);

        const verificationObj = {
            userId: user.id,
            email: user.email,
            code,
        };

        const encoded = Buffer.from(JSON.stringify(verificationObj)).toString('base64');
        const resetUrl = `${process.env.FRONTEND_BASE_URL}/auth/forgot-password/verify/${encoded}`;

        const body = generateForgetPasswordEmail(user.name, resetUrl);

        await this.mailService.send(user.email, 'Password Reset Request!', body);

        return {
            success: true,
            message: `Reset password link has been sent to ${user.email}`,
            code: RESPONSE_OK,
            data: null
        };
    }

    async verifyResetPasswordCode(verifyEmailDto: VerifyEmailDto) {
        const user = await this.authRepository.verifyCode(verifyEmailDto.email, verifyEmailDto.code);
        if (!user) {
            return {
                success: false,
                message: 'Invalid or expired verification code!',
                code: RESPONSE_ERROR,
                data: null
            };
        }

        return {
            success: true,
            message: 'Verification successful!',
            code: RESPONSE_OK,
            data: user
        };
    }

    async resetPassword(newPasswordDto: NewPasswordDto) {
        if (newPasswordDto.newPassword !== newPasswordDto.confirmPassword) {
            return {
                success: false,
                message: 'New password and confirm password do not match!',
                code: RESPONSE_ERROR,
                data: null
            };
        }

        const user = await this.authRepository.resetPassword(newPasswordDto);
        if (!user) {
            return {
                success: false,
                message: 'Invalid or expired the link!',
                code: RESPONSE_ERROR
            };
        }

        return {
            success: true,
            message: 'Successfully reset password!',
            code: RESPONSE_OK,
            data: user
        };
    }
}

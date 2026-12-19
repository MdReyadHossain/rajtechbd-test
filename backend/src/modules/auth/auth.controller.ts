import { Body, Controller, Get, Logger, Post, Put, Query, Res } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { Public } from 'src/common/public.decorator';
import { RESPONSE_INTERNAL_ERROR } from 'src/constants/coreConstants';
import { ResponseResult } from 'src/utils/responseUtils';
import { AuthService } from './auth.service';
import { ForgetPasswordDto } from './dto/forgetPassword.dto';
import { LoginDto } from './dto/login.dto';
import { NewPasswordDto } from './dto/newPassword.dto';
import { VerifyEmailDto } from './dto/verifyEmail.dto';

@Controller('api/auth')
export class AuthController {
    private readonly logger = new Logger(AuthController.name);
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Post('login')
    @ApiOperation({ summary: 'LoginDto' })
    async loginUser(@Body() loginDto: LoginDto, @Res() res: Response) {
        try {
            const result = await this.authService.loginUser(loginDto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            }
            return res.status(result.code)
                .json(ResponseResult.failure(result.code, result.message));
        } catch (error) {
            this.logger.error('Error in loginUser:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Post('forget/password')
    @ApiOperation({ summary: 'ForgetPasswordDto' })
    async forgetPassword(
        @Body() dto: ForgetPasswordDto,
        @Res() res: Response
    ) {
        try {
            const result = await this.authService.sendVerificationCode(dto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in forgetPassword:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Get('verify/reset/password')
    async verifyResetToken(@Query() dto: VerifyEmailDto, @Res() res: Response) {
        try {
            const result = await this.authService.verifyResetPasswordCode(dto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in verifyResetToken:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @Put('reset/password')
    @ApiOperation({ summary: 'NewPasswordDto' })
    async resetPassword(
        @Body() dto: NewPasswordDto,
        @Res() res: Response
    ) {
        try {
            const result = await this.authService.resetPassword(dto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in resetPassword:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Public()
    @ApiExcludeEndpoint()
    @Get('awake')
    async wakeUp() {
        this.logger.log('Wake up call received');
    }
}
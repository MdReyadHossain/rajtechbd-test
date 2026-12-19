import { ExceptionFilter, Catch, ArgumentsHost, BadRequestException, HttpException } from '@nestjs/common';
import { Response } from 'express';
import { ResponseResult } from '../utils/responseUtils';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const status = exception.getStatus();

        const exceptionResponse = exception.getResponse() as any;

        if (
            exception instanceof BadRequestException &&
            typeof exceptionResponse === 'object' &&
            exceptionResponse.message
        ) {
            return response.status(status).json(
                ResponseResult.validation(
                    exceptionResponse.message,
                    status,
                    exceptionResponse.message.join(', ')
                ),
            );
        }

        return response
            .status(status)
            .json(ResponseResult.failure(status, exception.message));
    }
}
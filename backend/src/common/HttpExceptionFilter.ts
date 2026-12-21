import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    BadRequestException,
    HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { ResponseResult } from '../utils/responseUtils';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const status = exception.getStatus();
        const exceptionResponse = exception.getResponse() as Record<string, unknown> | string;

        if (
            exception instanceof BadRequestException &&
            typeof exceptionResponse === 'object' &&
            exceptionResponse !== null &&
            'message' in exceptionResponse
        ) {
            const rawMessage = exceptionResponse.message;
            const joinedMessage = Array.isArray(rawMessage)
                ? rawMessage.join(', ')
                : String(rawMessage);

            return response
                .status(status)
                .json(ResponseResult.validation(rawMessage, status, joinedMessage));
        }

        if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
            const message =
                typeof exceptionResponse.message === 'string'
                    ? exceptionResponse.message
                    : exception.message;

            return response.status(status).json({
                status: false,
                code: status,
                message,
                ...exceptionResponse,
            });
        }

        return response
            .status(status)
            .json(ResponseResult.failure(status, exception.message));
    }
}

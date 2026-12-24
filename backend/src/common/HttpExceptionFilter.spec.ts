import {
    ArgumentsHost,
    BadRequestException,
    ConflictException,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { HttpExceptionFilter } from './HttpExceptionFilter';

describe('HttpExceptionFilter', () => {
    let filter: HttpExceptionFilter;
    let statusMock: jest.Mock;
    let jsonMock: jest.Mock;
    let host: ArgumentsHost;

    beforeEach(() => {
        filter = new HttpExceptionFilter();
        jsonMock = jest.fn();
        statusMock = jest.fn().mockReturnValue({ json: jsonMock });
        host = {
            switchToHttp: () => ({
                getResponse: () => ({ status: statusMock }),
            }),
        } as unknown as ArgumentsHost;
    });

    it('formats BadRequestException validation arrays into joined validation payload', () => {
        const exception = new BadRequestException([
            'cargoType should not be empty',
            'legs must contain at least 1 elements',
        ]);

        filter.catch(exception, host);

        expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
        expect(jsonMock).toHaveBeenCalledWith(
            expect.objectContaining({
                status: false,
                code: HttpStatus.BAD_REQUEST,
                message:
                    'cargoType should not be empty, legs must contain at least 1 elements',
            }),
        );
    });

    it('preserves structured ConflictException metadata such as reasonCode and currentVersion', () => {
        const exception = new ConflictException({
            message: 'Conflict: incident was already updated by Dispatcher Alpha',
            reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
            currentVersion: 2,
        });

        filter.catch(exception, host);

        expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
        expect(jsonMock).toHaveBeenCalledWith(
            expect.objectContaining({
                status: false,
                code: HttpStatus.CONFLICT,
                reasonCode: 'OPTIMISTIC_LOCK_CONFLICT',
                currentVersion: 2,
            }),
        );
    });

    it('formats plain string HttpException responses cleanly', () => {
        const exception = new HttpException('Service busy', HttpStatus.SERVICE_UNAVAILABLE);

        filter.catch(exception, host);

        expect(statusMock).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
        expect(jsonMock).toHaveBeenCalledWith(
            expect.objectContaining({
                status: false,
                code: HttpStatus.SERVICE_UNAVAILABLE,
                message: 'Service busy',
            }),
        );
    });
});

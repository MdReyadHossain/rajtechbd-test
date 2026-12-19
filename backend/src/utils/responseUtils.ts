import { RESPONSE_ERROR, RESPONSE_INTERNAL_ERROR } from "../constants/coreConstants";

export class ValidationErrorResponse {
    field: string = '';
    messages: string[] = [];
}

export class ResponseResult<T> {
    status: boolean;
    code: number;
    message: string;
    data: T | null;

    private constructor(
        status: boolean,
        code: number,
        message: string,
        data: T | null,
    ) {
        this.status = status;
        this.code = code;
        this.message = message;
        this.data = data;
    }

    static success<T>(code: number, message: string, data: T): ResponseResult<T> {
        return new ResponseResult<T>(true, code, message, data);
    }

    static failure<T>(
        code: number = RESPONSE_INTERNAL_ERROR,
        message: string = 'Internal Server Error',
    ): ResponseResult<T> {
        return new ResponseResult<T>(false, code, message, null);
    }

    static validation<T>(
        validationErrors: T,
        code: number = RESPONSE_ERROR,
        message: string = 'Enter data properly',
    ): ResponseResult<T> {
        return new ResponseResult<T>(false, code, message, validationErrors);
    }
}

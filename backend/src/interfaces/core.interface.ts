export interface IPaginationResponse<T> {
    rows: T[];
    count: number;
    page: number;
    perPage: number;
    pages: number;
}

export interface IServiceReturn<T> {
    success: boolean;
    code: number;
    message: string;
    data?: T;
}

export enum GenderEnum {
    male,
    female,
    other
}
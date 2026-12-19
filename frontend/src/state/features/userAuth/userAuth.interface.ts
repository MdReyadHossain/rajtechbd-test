export interface IUserInterface {
    id: number;
    companyId: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    image: string;
    address: string;
    city: string;
    country: string;
    designation: string;
    status: number;
    role: number;
}

export interface ILoginUserPayload {
    email: string;
    password: number;
}

export interface ILoginUserResponse {
    user: IUserInterface;
    token: string;
}

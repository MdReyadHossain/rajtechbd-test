import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class NewPasswordDto {
    @ApiProperty()
    @IsNotEmpty({ message: 'New password is required' })
    @IsString()
    newPassword: string;

    @ApiProperty()
    @IsNotEmpty({ message: 'Confirm password is required' })
    @IsString()
    confirmPassword: string;

    @ApiProperty()
    @IsNotEmpty({ message: 'code is required' })
    @IsString()
    code: string;

    @ApiProperty()
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Invalid email format' })
    @IsString()
    email: string;
}
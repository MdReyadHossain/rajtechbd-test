import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, Matches } from 'class-validator';
import { GenderEnum } from 'src/interfaces/core.interface';

export class CreateUserDto {
    @ApiProperty({ example: 'Reyad Hossain' })
    @IsNotEmpty({ message: "Name should not be empty" })
    name: string;

    @ApiProperty({ example: 'reyad@example.com' })
    @IsNotEmpty({ message: "Email should not be empty" })
    @IsEmail({}, { message: "Email is not valid" })
    email: string;

    @ApiProperty({ example: 'male', enum: ['male', 'female', 'other'] })
    @IsNotEmpty({ message: "Gender should not be empty" })
    @IsEnum(GenderEnum, { message: "Gender is not valid" })
    gender?: string;

    @ApiProperty({ example: 'password123' })
    @IsNotEmpty({ message: "Password should not be empty" })
    @Matches(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/, {
        message: "Password must be at least 6 characters long and contain both letters and numbers"
    })
    password?: string;

    @ApiProperty({ required: false, example: '+8801712345678' })
    @Matches(/^\+8801\d{9}$/, { message: "Phone number must be a valid Bangladeshi number starting with +8801" })
    phoneNumber?: string;
}

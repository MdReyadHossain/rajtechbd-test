import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/createUser.dto';
import { UpdateUserDto } from './dto/updateUser.dto';
import { IPaginationResponse, IServiceReturn } from 'src/interfaces/core.interface';
import { UserRepository } from './users.repository';
import { UserEntity } from './entities/user.entity';
import { RESPONSE_CREATED, RESPONSE_ERROR, RESPONSE_NOT_FOUND, RESPONSE_OK } from 'src/constants/coreConstants';

@Injectable()
export class UsersService {
    constructor(private readonly userRepository: UserRepository) { }

    async create(createUserDto: CreateUserDto): Promise<IServiceReturn<CreateUserDto | null>> {
        const userExists = await this.userRepository.getUserByEmail(createUserDto.email);
        if (userExists) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'User is already exists',
                data: null
            }
        }
        const user = await this.userRepository.create(createUserDto);
        if (!user) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'An error occurred while creating user',
                data: null
            }
        }
        return {
            success: true,
            code: RESPONSE_CREATED,
            message: 'UserEntity created successfully',
            data: user
        }
    }

    async findAll(page: number = 1, perPage: number = 10, searchText: string = ''): Promise<IServiceReturn<IPaginationResponse<UserEntity>>> {
        const paginatedUsers = await this.userRepository.findAll(page, perPage, searchText);
        if (paginatedUsers.rows?.length === 0) {
            return {
                success: false,
                code: RESPONSE_NOT_FOUND,
                message: 'No users found',
                data: paginatedUsers
            }
        }
        return {
            success: true,
            code: RESPONSE_OK,
            message: 'Users fetched successfully',
            data: paginatedUsers
        }
    }

    async getProfile(id: number): Promise<IServiceReturn<UserEntity>> {
        const user = await this.userRepository.getUserById(id);
        if (!user) {
            return {
                success: false,
                code: RESPONSE_NOT_FOUND,
                message: 'No users found',
            }
        }
        return {
            success: true,
            code: RESPONSE_OK,
            message: 'Successfully found user',
            data: user
        }
    }

    async update(updateUserDto: UpdateUserDto): Promise<IServiceReturn<UpdateUserDto | null>> {
        const userExists = await this.userRepository.getUserById(updateUserDto.id);
        if (!userExists) {
            return {
                success: false,
                code: RESPONSE_NOT_FOUND,
                message: 'UserEntity not found',
                data: null
            }
        }
        const user = await this.userRepository.update(updateUserDto);
        return {
            success: true,
            code: RESPONSE_OK,
            message: 'UserEntity updated successfully',
            data: user
        }
    }

    async remove(id: number): Promise<IServiceReturn<UserEntity | null>> {
        const userExists = await this.userRepository.getUserById(id);
        if (!userExists) {
            return {
                success: false,
                code: RESPONSE_NOT_FOUND,
                message: 'UserEntity not found',
                data: null
            }
        }
        const isDeleted = await this.userRepository.delete(id);
        if (!isDeleted) {
            return {
                success: false,
                code: RESPONSE_ERROR,
                message: 'UserEntity not deleted',
                data: null
            }
        }
        return {
            success: true,
            code: RESPONSE_OK,
            message: 'UserEntity removed successfully',
            data: userExists
        }
    }
}

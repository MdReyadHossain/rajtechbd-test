import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IPaginationResponse } from "src/interfaces/core.interface";
import { paginateData } from "src/utils/coreUtils";
import { Repository } from "typeorm";
import { CreateUserDto } from "./dto/createUser.dto";
import { UpdateUserDto } from "./dto/updateUser.dto";
import { UserEntity } from "./entities/user.entity";
import { removeKeys } from "src/utils/secretKeyRemover";

@Injectable()
export class UserRepository {
    constructor(
        @InjectRepository(UserEntity) private userRepo: Repository<UserEntity>,
    ) { }

    async getUserById(id: number): Promise<UserEntity | null> {
        const user = await this.userRepo.findOne({ where: { id } });
        return removeKeys(user as UserEntity, ['password']);
    }

    async getUserByEmail(email: string): Promise<UserEntity | null> {
        const user = await this.userRepo.findOne({ where: { email } });
        return removeKeys(user as UserEntity, ['password']);
    }

    async create(createUserDto: CreateUserDto): Promise<UserEntity | null> {
        const user = await this.userRepo.save(createUserDto);
        return removeKeys(user, ['password']);
    }

    async findAll(page: number = 1, perPage: number = 10, searchText: string = ''): Promise<IPaginationResponse<UserEntity>> {
        const queryBuilder = this.userRepo.createQueryBuilder('user');

        if (searchText) {
            queryBuilder.where(
                'LOWER(user.email) LIKE LOWER(:searchText) OR LOWER(user.name) LIKE LOWER(:searchText)',
                { searchText: `%${searchText}%` }
            );
        }
        const data = await paginateData(queryBuilder, page, perPage, ['password']);
        return data;
    }

    async update(updateUserDto: UpdateUserDto): Promise<UserEntity | null> {
        const user = await this.userRepo.findOne({ where: { id: updateUserDto?.id } });
        const updatedUser: UserEntity = {
            name: updateUserDto?.name,
            email: updateUserDto?.email,
            phoneNumber: updateUserDto?.phoneNumber,
            password: user?.password as string,
            id: updateUserDto?.id,
            updatedAt: new Date(),
        }
        await this.userRepo.save(updatedUser);
        return removeKeys(updatedUser, ['password']);
    }

    async delete(id: number): Promise<boolean> {
        const result = await this.userRepo.delete(id);
        return typeof result.affected === 'number' && result.affected > 0;
    }
}

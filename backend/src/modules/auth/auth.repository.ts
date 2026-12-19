import { InjectRepository } from "@nestjs/typeorm";
import { LoginDto } from "./dto/login.dto";
import { Repository } from "typeorm";
import { UserEntity } from "../users/entities/user.entity";
import { AuthEntity } from "./entities/auth.entity";
import { NewPasswordDto } from "./dto/newPassword.dto";
import { removeKeys } from "src/utils/secretKeyRemover";
import { VERIFICATION_TIME_LIMIT } from "src/constants/coreConstants";

export class AuthRepository {
    constructor(
        @InjectRepository(UserEntity) private userRepo: Repository<UserEntity>,
        @InjectRepository(AuthEntity) private authRepo: Repository<AuthEntity>,
    ) { }

    async loginUser(loginDto: LoginDto): Promise<UserEntity | null> {
        const user = await this.userRepo.findOne({
            where: {
                email: loginDto.email,
                password: loginDto.password
            }
        });
        if (!user) return null;

        return removeKeys(user, ['password']);
    }

    async setVerificationCode(code: string, user: UserEntity): Promise<boolean> {
        const result = await this.authRepo.save({ user, code: code });
        return !!result;
    }

    async verifyCode(email: string, code: string): Promise<UserEntity | null> {
        const latest = await this.authRepo.findOne({
            where: { user: { email } },
            relations: ['user'],
            order: { id: 'DESC' },
        });

        if (!latest || latest.code !== code) {
            return null;
        }

        if (!latest.createdAt) {
            return null;
        }
        const expired = new Date(latest.createdAt.getTime() + VERIFICATION_TIME_LIMIT * 60 * 1000);
        if (expired < new Date()) {
            return null;
        }

        return removeKeys(latest.user, ['password']);
    }

    async resetPassword(userPasswordDto: NewPasswordDto): Promise<UserEntity | null> {
        const { email, newPassword } = userPasswordDto;

        const verification = await this.authRepo.findOne({
            where: { user: { email } },
            relations: ['user'],
            order: { id: 'DESC' },
        });

        if (!verification || !verification.createdAt) {
            return null;
        }
        const expired = new Date(verification.createdAt.getTime() + VERIFICATION_TIME_LIMIT * 60 * 1000);
        if (expired < new Date()) {
            return null;
        }

        const user = await this.userRepo.findOne({ where: { email } });

        if (!user) return null;

        user.password = newPassword;
        user.updatedAt = new Date();

        await this.userRepo.save(user);

        if (verification) {
            await this.authRepo.remove(verification);
        }

        return removeKeys(user, ['password']);
    }

}
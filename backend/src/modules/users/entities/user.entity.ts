import { AuthEntity } from "src/modules/auth/entities/auth.entity";
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity("Users")
export class UserEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ default: '' })
    name: string;

    @Column({ default: '' })
    email: string;

    @Column({ default: '' })
    password?: string;

    @Column({
        type: 'enum',
        enum: ['male', 'female', 'other'],
        default: 'other',
    })
    gender?: string;

    @Column({ default: '' })
    phoneNumber?: string;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt?: Date;

    @CreateDateColumn({ type: 'timestamptz' })
    updatedAt?: Date;

    @OneToMany(() => AuthEntity, (auth) => auth.user)
    auth?: AuthEntity[];
}

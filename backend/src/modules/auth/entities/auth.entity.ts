import { UserEntity } from "src/modules/users/entities/user.entity";
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("Auths")
export class AuthEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => UserEntity, (user) => user.id, { onDelete: 'CASCADE' })
    @JoinColumn()
    user: UserEntity;

    @Column({ default: '' })
    code: string;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt?: Date;

    @CreateDateColumn({ type: 'timestamptz' })
    updatedAt?: Date;
}

import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'hubs' })
export class Hub {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 20, unique: true })
    code!: string;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'double precision' })
    lat!: number;

    @Column({ type: 'double precision' })
    lng!: number;
}

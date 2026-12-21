import { IPaginationResponse } from '../interfaces/core.interface';
import { SelectQueryBuilder, ObjectLiteral } from 'typeorm';

export const paginateData = async <T extends ObjectLiteral>(
    queryBuilder: SelectQueryBuilder<T>,
    page: number = 1,
    perPage: number = 10,
    deleteKeys: string[] = [],
): Promise<IPaginationResponse<T>> => {
    queryBuilder.orderBy(`${queryBuilder.alias}.id`, 'DESC');

    const [data, total] = await queryBuilder
        .skip((page - 1) * perPage)
        .take(perPage)
        .getManyAndCount();

    const sanitizedData = data.map((item) => {
        const entries = Object.entries(item).filter(([key]) => !deleteKeys.includes(key));
        return Object.fromEntries(entries) as T;
    });

    return {
        rows: sanitizedData,
        count: total,
        page: Number(page),
        perPage: Number(perPage),
        pages: Math.ceil(total / perPage),
    };
};

export function mapDtoToEntity<TDto, TEntity>(dto: TDto, entity: TEntity): TEntity {
    if (typeof entity === 'object' && entity !== null) {
        Object.assign(entity as object, dto);
    }
    return entity;
}

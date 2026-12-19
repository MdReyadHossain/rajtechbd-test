import { CreateUserDto } from './createUser.dto';

import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto extends CreateUserDto {
    @ApiProperty({ example: 12 })
    id: number;
}

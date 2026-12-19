import { Body, Controller, Delete, Get, Logger, Post, Put, Query, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiQuery } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ApiAuth } from 'src/common/api-auth.decorator';
import { Public } from 'src/common/public.decorator';
import { RESPONSE_INTERNAL_ERROR } from 'src/constants/coreConstants';
import { ResponseResult } from 'src/utils/responseUtils';
import { CreateUserDto } from './dto/createUser.dto';
import { UpdateUserDto } from './dto/updateUser.dto';
import { UsersService } from './users.service';

@Controller('api/user')
@ApiAuth()
export class UsersController {
    private readonly logger = new Logger(UsersController.name);
    constructor(private readonly usersService: UsersService) { }

    @Public()
    @Post('create')
    @ApiOperation({ summary: 'CreateUserDto' })
    async create(@Body() createUserDto: CreateUserDto, @Res() res: Response) {
        try {
            const result = await this.usersService.create(createUserDto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in create:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Get('list')
    @ApiQuery({ name: 'searchText', required: false })
    async findAll(
        @Query('page') page: number = 1,
        @Query('perPage') perPage: number = 10,
        @Query('searchText') searchText: string = '',
        @Res() res: Response
    ) {
        try {
            const result = await this.usersService.findAll(page, perPage, searchText);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in findAll:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Get('profile')
    async getProfile(@Req() req: Request, @Res() res: Response) {
        try {
            const user = (req as any).user;
            const result = await this.usersService.getProfile(user.id);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in getProfile:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Put('update')
    @ApiOperation({ summary: 'UpdateUserDto' })
    async update(@Body() updateUserDto: UpdateUserDto, @Res() res: Response) {
        try {
            const result = await this.usersService.update(updateUserDto);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in update:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }

    @Delete('delete')
    async remove(@Query('id') id: number, @Res() res: Response) {
        try {
            const result = await this.usersService.remove(id);
            if (result.success) {
                return res.status(result.code)
                    .json(ResponseResult.success(result.code, result.message, result.data));
            } else {
                return res.status(result.code)
                    .json(ResponseResult.failure(result.code, result.message));
            }
        } catch (error) {
            this.logger.error('Error in remove:', error);
            return res.status(RESPONSE_INTERNAL_ERROR)
                .json(ResponseResult.failure());
        }
    }
}

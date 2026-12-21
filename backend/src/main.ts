import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/HttpExceptionFilter';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.enableCors({
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        credentials: true,
    });

    const config = new DocumentBuilder()
        .setTitle('Cold-Chain Cargo Capacity & Emergency Re-allocation API')
        .setDescription(
            'API documentation for the Cold-Chain Cargo Capacity & Emergency Re-allocation Platform',
        )
        .setVersion('1.0')
        .build();
    const documentFactory = () => SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('swagger', app, documentFactory);
    await app.listen(process.env.BACKEND_PORT ?? 3000, '0.0.0.0');
}

bootstrap();

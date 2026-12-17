import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in server/.env');

    const app = await NestFactory.create(AppModule);
    app.enableCors();
    await app.listen(3000);
    console.log('Server is running on port 3000');
}
bootstrap();   
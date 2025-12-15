import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SocketGateway } from './gateway/socket.gateway';
import { LocationService } from './services/location.service';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService, SocketGateway, LocationService],
})
export class AppModule {}

import { Injectable } from '@nestjs/common';

@Injectable()
export class LocationService {
  generateLocation() {
    setInterval(() => {
      console.log('ar');
    }, 500);
  }
}

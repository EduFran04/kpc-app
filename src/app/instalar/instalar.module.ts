import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { InstalarPage } from './instalar.page';
import { InstalarPageRoutingModule } from './instalar-routing.module';

@NgModule({
  imports: [CommonModule, IonicModule, InstalarPageRoutingModule],
  declarations: [InstalarPage],
})
export class InstalarPageModule {}

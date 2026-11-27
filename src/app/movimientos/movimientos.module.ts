import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { MovimientosPage } from './movimientos.page';
import { MovimientosPageRoutingModule } from './movimientos-routing.module';

@NgModule({
  imports: [CommonModule, IonicModule, MovimientosPageRoutingModule],
  declarations: [MovimientosPage],
})
export class MovimientosPageModule {}

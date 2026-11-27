import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { CajaPage } from './caja.page';
import { ConfiguracionPage } from './configuracion.page';
import { CajaPageRoutingModule } from './caja-routing.module';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, CajaPageRoutingModule],
  declarations: [CajaPage, ConfiguracionPage],
})
export class CajaPageModule {}
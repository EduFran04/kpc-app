import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { ClientePage } from './cliente.page';
import { ClientePageRoutingModule } from './cliente-routing.module';

@NgModule({
  imports: [CommonModule, IonicModule, ClientePageRoutingModule],
  declarations: [ClientePage],
})
export class ClientePageModule {}

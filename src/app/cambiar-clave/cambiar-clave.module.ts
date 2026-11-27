import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { CambiarClavePage } from './cambiar-clave.page';
import { CambiarClavePageRoutingModule } from './cambiar-clave-routing.module';

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, CambiarClavePageRoutingModule],
  declarations: [CambiarClavePage],
})
export class CambiarClavePageModule {}

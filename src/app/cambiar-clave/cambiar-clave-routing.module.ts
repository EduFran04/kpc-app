import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CambiarClavePage } from './cambiar-clave.page';

const routes: Routes = [
  {
    path: '',
    component: CambiarClavePage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CambiarClavePageRoutingModule {}

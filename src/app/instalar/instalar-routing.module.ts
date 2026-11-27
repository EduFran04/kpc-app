import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InstalarPage } from './instalar.page';

const routes: Routes = [{ path: '', component: InstalarPage }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InstalarPageRoutingModule {}
import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { cajaGuard, claveGuard, clienteGuard } from './core/auth.guards';

const routes: Routes = [
  {
    path: 'home',
    loadChildren: () => import('./home/home.module').then(m => m.HomePageModule)
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadChildren: () => import('./login/login.module').then(m => m.LoginPageModule)
  },
  {
    path: 'create-account',
    canActivate: [cajaGuard],
    loadChildren: () => import('./create-account/create-account.module').then(m => m.CreateAccountPageModule)
  },
  {
    path: 'instalar',
    canActivate: [cajaGuard],
    loadChildren: () => import('./instalar/instalar.module').then(m => m.InstalarPageModule)
  },
  {
    path: 'cambiar-clave',
    canActivate: [claveGuard],
    loadChildren: () => import('./cambiar-clave/cambiar-clave.module').then(m => m.CambiarClavePageModule)
  },
  {
    path: 'cliente',
    canActivate: [clienteGuard],
    loadChildren: () => import('./cliente/cliente.module').then(m => m.ClientePageModule)
  },
  {
    path: 'caja',
    canActivate: [cajaGuard],
    loadChildren: () => import('./caja/caja.module').then(m => m.CajaPageModule)
  },
  {
    path: 'main',
    redirectTo: 'cliente/inicio',
    pathMatch: 'full'
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }

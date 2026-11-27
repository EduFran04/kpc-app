import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';
import { Usuario, nombreCompleto } from '../core/models';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.page.html',
  styleUrls: ['./menu.page.scss'],
  standalone: false,
})
export class MenuPage implements OnInit {
  usuario: Usuario | null = null;
  readonly nombreCompleto = nombreCompleto;

  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.store.usuario$.subscribe((usuario) => {
      this.usuario = usuario;
    });
  }

  movimientos(): void {
    this.router.navigateByUrl('/cliente/movimientos');
  }

  salir(): void {
    this.store.salir();
    void this.router.navigateByUrl('/home', { replaceUrl: true });
  }
}

import { Component, OnInit } from '@angular/core';
import { DemoStoreService } from '../core/demo-store.service';
import { Regla, Usuario, describirRegla, dinero, nombreCompleto } from '../core/models';

@Component({
  selector: 'app-main',
  templateUrl: './main.page.html',
  styleUrls: ['./main.page.scss'],
  standalone: false,
})
export class MainPage implements OnInit {
  usuario: Usuario | null = null;
  reglas: Regla[] = [];
  ayuda = false;
  readonly dinero = dinero;
  readonly describirRegla = describirRegla;
  readonly nombreCompleto = nombreCompleto;

  constructor(private store: DemoStoreService) {}

  ngOnInit(): void {
    this.store.usuario$.subscribe((usuario) => {
      this.usuario = usuario;
    });
    this.store.data$.subscribe((data) => {
      this.reglas = data.reglas.filter((regla) => regla.activa);
    });
  }

  valorEnDolares(): number {
    return this.usuario?.puntos ?? 0;
  }
}

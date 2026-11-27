import { Component, OnInit } from '@angular/core';
import { DemoStoreService } from '../core/demo-store.service';
import { Movimiento, dinero, fechaLocal } from '../core/models';

@Component({
  selector: 'app-movimientos',
  templateUrl: './movimientos.page.html',
  styleUrls: ['./movimientos.page.scss'],
  standalone: false,
})
export class MovimientosPage implements OnInit {
  movimientos: Movimiento[] = [];
  readonly dinero = dinero;
  readonly fechaLocal = fechaLocal;

  constructor(private store: DemoStoreService) {}

  ngOnInit(): void {
    this.store.data$.subscribe((data) => {
      const usuario = this.store.usuarioActual();
      this.movimientos = usuario
        ? data.movimientos.filter((movimiento) => movimiento.usuarioId === usuario.id)
        : [];
    });
  }
}

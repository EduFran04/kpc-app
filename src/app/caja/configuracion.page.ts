import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';
import { Regla, describirRegla } from '../core/models';

@Component({
  selector: 'app-configuracion',
  templateUrl: './configuracion.page.html',
  styleUrls: ['./configuracion.page.scss'],
  standalone: false,
})
export class ConfiguracionPage implements OnInit {
  reglas: Regla[] = [];
  error = '';
  aviso = '';
  readonly describirRegla = describirRegla;
  private cargado = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.store.data$.subscribe((data) => {
      if (this.cargado) {
        return;
      }
      this.reglas = JSON.parse(JSON.stringify(data.reglas)) as Regla[];
      this.cargado = true;
    });
  }

  async guardar(): Promise<void> {
    this.aviso = '';
    this.error = (await this.store.guardarReglas(this.reglas)) ?? '';
    if (!this.error) {
      this.aviso = 'Los tipos quedaron guardados. La siguiente compra usa estos valores.';
    }
  }

  volver(): void {
    this.router.navigateByUrl('/caja');
  }
}

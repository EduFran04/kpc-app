import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-main',
  templateUrl: './main.page.html',
  styleUrls: ['./main.page.scss'],
  standalone: false,
})
export class MainPage implements OnInit {

  usuario: any;
  puntos = 0
  constructor() { }

  ngOnInit() {
    this.usuario = localStorage.getItem('usuario');
    this.usuario = JSON.parse(this.usuario);
  }

}

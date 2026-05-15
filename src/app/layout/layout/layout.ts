import { Component } from '@angular/core';
import { Navigation } from '../../shared/navigation/navigation';
import { RouterOutlet } from '@angular/router';
import { LucideSearch, LucideMail, LucideBell } from '@lucide/angular';

@Component({
  selector: 'app-layout',
  imports: [Navigation, RouterOutlet, LucideSearch, LucideMail, LucideBell],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {}

import {
  Component,
  inject,
  Injectable,
  Input,
  input,
  Output,
} from "@angular/core";
import { BehaviorSubject, debounceTime, shareReplay, Subject } from "rxjs";

export type ClientsFilterFormValue = Partial<{
  name: string;
  email: string;
  registeredBefore: string | null;
  registeredAfter: string | null;
}>;

@Component({
  selector: "app-clients-filter-form",
  imports: [],
  templateUrl: "./clients-filter-form.component.html",
})
export class ClientsFilterFormComponent {
  private readonly injected = inject(SampleService);
  protected mutableInjected = inject(SampleService);

  public readonly input = input.required<string>();

  protected readonly projection$ = this.injected.dataStream$;

  protected mutable!: string;

  protected readonly constant = "constant";

  protected readonly imported = Component;
  protected readonly importWithNew = new Component({});

  @Input() set setter(value: boolean) {
    this.subject$.next(value);
  }

  protected readonly subject$ = new BehaviorSubject(false);

  @Output() public readonly output$ = this.projection$.pipe(
    debounceTime(300),
    shareReplay(1),
  );
}

@Injectable()
export class SampleService {
  public readonly dataStream$ = new Subject<boolean>();
}

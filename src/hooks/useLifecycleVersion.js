// useLifecycleVersion.js — wersja magazynu cyklu życia inicjatywy jako
// zewnętrzny store React (useSyncExternalStore). Każde saveLifecycle() zwiększa
// licznik, więc komponenty z tą wartością w zależnościach przeliczają się
// natychmiast po decyzji urzędu / głosie / check-inie — zero odświeżania.
import { useSyncExternalStore } from 'react';
import { subscribeLifecycle, getLifecycleVersion } from '../utils/initiativeLifecycle';

const subscribe = (fn) => subscribeLifecycle(fn);

export const useLifecycleVersion = () =>
    useSyncExternalStore(subscribe, getLifecycleVersion, getLifecycleVersion);

export default useLifecycleVersion;

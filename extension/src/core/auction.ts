// Auction data attached to a PropertyRecord. Every datum keeps the BOE evidence; missing values stay 'unavailable' (never invented).
import { official, unavailable, type Evidence, type Field } from './evidence';

export interface AuctionRecord {
  id: string; url: string; lot: number | null; lotCount: number | null; rcCount: number;
  assetType: Field<string>; type: Field<string>; status: Field<string>; start: Field<string>; end: Field<string>;
  valor: Field<number>; tasacion: Field<number>; deposit: Field<number>; claimed: Field<number>; step: Field<number>; minBid: Field<string>;
  description: Field<string>; address: Field<string>; locality: Field<string>; province: Field<string>; postalCode: Field<string>;
  cargas: Field<string>; possession: Field<string>; finca: Field<string>; announcement: Field<string>;
}
export const boeField = <T,>(v: T | null | undefined, ev: Evidence): Field<T> => (v === null || v === undefined ? unavailable<T>('El portal no publica este dato') : official(v, ev));

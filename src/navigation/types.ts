import type { ParsedReceipt } from '../domain/types';

export type RootStackParamList = {
  Tabs: undefined;
  ReviewReceipt: { parsed: ParsedReceipt };
  ProductDetail: { productId: number };
};

export type TabParamList = {
  Home: undefined;
  Add: undefined;
  Products: undefined;
  Settings: undefined;
};

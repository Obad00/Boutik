import { useEffect, useMemo, useState } from 'react';
import { Package, SearchX } from 'lucide-react';
import { useShop } from '../hooks/useShop';
import { useProductsStore } from '../store/productsStore';
import { useCustomersStore } from '../store/customersStore';
import { useCartStore } from '../store/cartStore';
import { useOrdersStore } from '../store/ordersStore';
import { useSettingsStore } from '../store/settingsStore';
import { usePrinter } from '../hooks/usePrinter';
import { usePendingOperation } from '../hooks/usePendingOperation';
import { ProductSearchBar } from '../components/sale/ProductSearchBar';
import { CategoryFilter } from '../components/sale/CategoryFilter';
import { ProductGrid } from '../components/sale/ProductGrid';
import { Cart } from '../components/sale/Cart';
import { CartDrawer } from '../components/sale/CartDrawer';
import { PaymentModal, type SaleCustomer, type SaleIssue } from '../components/sale/PaymentModal';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ReceiptCard } from '../components/receipt/ReceiptCard';
import { ServiceError, errorMessage } from '../services/errors';
import type { CreateOrderInput } from '../services/interfaces';
import type { PaymentMode } from '../types';

/** Ce que le boutiquier doit trancher après un refus du serveur. */
function saleIssue(error: unknown): SaleIssue | null {
  if (!error) return null;
  const data = error instanceof ServiceError ? error.data : {};
  if (data.code === 'price_changed' && Array.isArray(data.changes)) {
    return { kind: 'prices', changes: data.changes, total: Number(data.total) };
  }
  if (data.code === 'customer_exists' && Array.isArray(data.customers)) {
    return { kind: 'customer', matches: data.customers };
  }
  return { kind: 'message', text: errorMessage(error) };
}

export function SalePage() {
  const { shop_id } = useShop();
  const products = useProductsStore((s) => s.products);
  const categories = useProductsStore((s) => s.categories);
  const loadingProducts = useProductsStore((s) => s.isLoading);
  const fetchProducts = useProductsStore((s) => s.fetchAll);

  const customers = useCustomersStore((s) => s.customers);
  const fetchCustomers = useCustomersStore((s) => s.fetchAll);

  const settings = useSettingsStore((s) => s.settings);
  const fetchSettings = useSettingsStore((s) => s.fetch);

  const lines = useCartStore((s) => s.lines);
  const addProduct = useCartStore((s) => s.addProduct);
  const applyPrices = useCartStore((s) => s.applyPrices);
  const clearCart = useCartStore((s) => s.clear);
  const total = useCartStore((s) => s.total());

  const createOrder = useOrdersStore((s) => s.createOrder);
  const sale = usePendingOperation<CreateOrderInput>('sale');
  const issue = useMemo(() => saleIssue(sale.error), [sale.error]);
  const printer = usePrinter();

  const inCart = useMemo(() => Object.fromEntries(lines.map((l) => [l.product_id, l.quantity])), [lines]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  // App rouverte sur une vente non confirmée : la montrer tout de suite.
  const [paymentOpen, setPaymentOpen] = useState(!!sale.pending);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<ReturnType<typeof useOrdersStore.getState>['lastOrder']>(null);

  useEffect(() => {
    if (!shop_id) return;
    fetchProducts(shop_id);
    fetchCustomers(shop_id);
    fetchSettings(shop_id);
  }, [shop_id, fetchProducts, fetchCustomers, fetchSettings]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || p.category_id === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  function saleInput(mode: PaymentMode, customer?: SaleCustomer): CreateOrderInput {
    const cart = useCartStore.getState();
    return {
      items: cart.lines,
      total: cart.total(),
      payment_mode: mode,
      customer_id: customer?.id,
      customer_name: customer?.name,
      // Créé par le serveur avec la vente : les deux, ou rien.
      new_customer:
        customer && !customer.id ? { name: customer.name, phone: customer.phone, confirmed: customer.confirmed } : undefined,
    };
  }

  async function record(input: CreateOrderInput) {
    const order = await createOrder(shop_id!, input);
    clearCart();
    setLastOrder(order);
    setPaymentOpen(false);
    setCartDrawerOpen(false);
    setReceiptOpen(true);
    // La vente est enregistrée : le ticket n'attend pas le réseau.
    void fetchProducts(shop_id!).catch(() => undefined);
    if (order.payment_mode === 'credit') void fetchCustomers(shop_id!).catch(() => undefined);
  }

  function handleConfirmPayment(mode: PaymentMode, customer?: SaleCustomer) {
    void sale.run(() => record(saleInput(mode, customer)));
  }

  function handleAcceptPrices(mode: PaymentMode, customer?: SaleCustomer) {
    if (issue?.kind === 'prices') applyPrices(issue.changes);
    handleConfirmPayment(mode, customer);
  }

  function handleClosePayment() {
    setPaymentOpen(false);
    if (sale.error && shop_id) void fetchProducts(shop_id).catch(() => undefined);
    sale.clearError();
  }

  async function handlePrintBluetooth() {
    if (!lastOrder || !settings) return;
    if (!printer.isBluetoothSupported) {
      alert("Web Bluetooth n'est pas disponible sur ce navigateur. Utilisez Chrome ou Edge.");
      return;
    }
    const ok = await printer.printBluetooth(
      lastOrder,
      settings.shop_name,
      settings.address,
      settings.receipt_footer,
    );
    if (!ok) {
      alert(
        printer.error ??
          "L'impression Bluetooth a échoué. Vérifiez que l'imprimante est allumée et que le Bluetooth est activé.",
      );
    }
  }

  async function handlePrintWindow() {
    if (!lastOrder || !settings) return;
    try {
      await printer.printWindow(lastOrder, settings);
    } catch {
      alert(
        printer.error ??
          "Impossible d'ouvrir la fenetre d'impression.",
      );
    }
  }

  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6 pb-4">
      <div className="flex gap-6 max-w-7xl mx-auto">
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Collé sous l'en-tête : avec 100 articles, la recherche reste à portée. */}
          <div className="sticky top-[calc(max(env(safe-area-inset-top),0.5rem)+3.25rem)] lg:top-0 z-20 -mx-4 md:-mx-6 lg:mx-0 px-4 md:px-6 lg:px-0 -mt-4 md:-mt-6 pt-4 md:pt-6 pb-2 -mb-2 bg-[var(--color-canvas)] flex flex-col gap-2.5">
            <ProductSearchBar value={search} onChange={setSearch} />
            <CategoryFilter categories={categories} selected={category} onSelect={setCategory} />
          </div>
          {filtered.length > 0 ? (
            <ProductGrid products={filtered} inCart={inCart} onAdd={(p) => (sale.pending ? setPaymentOpen(true) : addProduct(p, 1))} />
          ) : products.length > 0 ? (
            <EmptyState icon={<SearchX size={22} />} title="Aucun article trouvé" subtitle="Essayez un autre nom ou une autre catégorie." />
          ) : (
            loadingProducts && <EmptyState icon={<Package size={22} />} title="Chargement des articles…" />
          )}
          {/* Place de la barre du panier, pour voir le dernier article en entier. */}
          <div className="h-16 lg:hidden" />
        </div>

        <div className="hidden lg:block w-[360px] shrink-0 sticky top-6 self-start bg-[var(--color-surface)] rounded-[var(--radius-card-lg)] border border-[var(--color-border)] p-5 h-[calc(100vh-3rem)]">
          <h2 className="font-display font-bold text-lg mb-4">Panier</h2>
          <div className="h-[calc(100%-2.5rem)]">
            <Cart onCheckout={() => setPaymentOpen(true)} />
          </div>
        </div>
      </div>

      <CartDrawer open={cartDrawerOpen} onOpenChange={setCartDrawerOpen} onCheckout={() => setPaymentOpen(true)} />

      {/* Nouvelle clé après chaque vente : le mode « crédit » et le client ne passent pas à la vente suivante. */}
      <PaymentModal
        key={lastOrder?.id ?? 'first-sale'}
        open={paymentOpen}
        onClose={handleClosePayment}
        total={total}
        customers={customers}
        onConfirm={handleConfirmPayment}
        isSubmitting={sale.isBusy}
        pending={sale.pending}
        isUnconfirmed={sale.isUnconfirmed}
        issue={issue}
        onRetry={() => sale.pending && void sale.run(() => record(sale.pending!))}
        onModify={() => sale.pending && void sale.modify(() => record(sale.pending!))}
        onAcceptPrices={handleAcceptPrices}
      />

      <Modal open={receiptOpen} onClose={() => setReceiptOpen(false)} title="Ticket de vente">
        {lastOrder && settings && (
          <ReceiptCard
            order={lastOrder}
            shopName={settings.shop_name}
            address={settings.address}
            footer={settings.receipt_footer}
            onPrintWindow={handlePrintWindow}
            isPrintingWindow={printer.isPrintingWindow}
            onPrintBluetooth={handlePrintBluetooth}
            isPrintingBluetooth={printer.isPrinting}
            isBluetoothSupported={printer.isBluetoothSupported}
            onDone={() => setReceiptOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
}

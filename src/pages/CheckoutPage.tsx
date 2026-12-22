import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { LuLock, LuShoppingBag } from 'react-icons/lu';

import CheckoutAddress from '../components/CheckoutAddress';
import CheckoutDelivery from '../components/CheckoutDelivery';
import CheckoutPayment from '../components/CheckoutPayment';
import CheckoutSteps from '../components/CheckoutSteps';
import EmptyState from '../components/EmptyState';
import OrderSummary from '../components/OrderSummary';
import { useSession, type User } from '../lib/auth';
import { cart, useCart } from '../lib/cart';
import {
  DELIVERY_METHODS,
  digitsOnly,
  orderTotals,
  promoStore,
  type CheckoutForm,
} from '../lib/checkout';
import { COUNTRIES, defaultCountry } from '../lib/countries';
import { formatPrice } from '../lib/format';
import {
  addressStore,
  newOrderNumber,
  saveOrder,
  type ShippingAddress,
} from '../lib/orders';
import { useStore } from '../lib/store';

function accountAddress(user?: User): Partial<ShippingAddress> {
  if (!user) return {};
  const country = COUNTRIES.find((c) => c.name === user.address.country);
  return {
    email: user.email,
    fullName: `${user.firstName} ${user.lastName}`,
    address: user.address.address,
    city: user.address.city,
    zip: user.address.postalCode,
    ...(country && { country: country.code }),
  };
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { lines } = useCart();
  const promoCode = useStore(promoStore) ?? undefined;
  const savedAddress = useStore(addressStore);
  const session = useSession();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutForm>({
    mode: 'onTouched',
    defaultValues: {
      email: '',
      fullName: '',
      address: '',
      city: '',
      zip: '',
      country: defaultCountry(),
      ...savedAddress,
      ...accountAddress(session?.user),
      delivery: 'standard',
      cardNumber: '',
      expiry: '',
      cvv: '',
    },
  });

  const delivery = useWatch({ control, name: 'delivery' });
  const totals = orderTotals(lines, delivery, promoCode);

  if (lines.length === 0) {
    return (
      <>
        <title>Checkout | FakeShop</title>
        <h1 className="sr-only">Checkout</h1>
        <EmptyState
          icon={LuShoppingBag}
          title="Your cart is empty"
          actions={
            <Link to="/products" className="btn-primary">
              Browse products
            </Link>
          }
        >
          <p>Add something to your cart before checking out.</p>
        </EmptyState>
      </>
    );
  }

  const onSubmit = (data: CheckoutForm) => {
    const shipping: ShippingAddress = {
      email: data.email.trim(),
      fullName: data.fullName.trim(),
      address: data.address.trim(),
      city: data.city.trim(),
      zip: data.zip.trim(),
      country: data.country,
    };
    const number = newOrderNumber();
    saveOrder({
      number,
      placedAt: new Date().toISOString(),
      lines,
      totals,
      promoCode,
      delivery: data.delivery,
      shipping,
      cardLast4: digitsOnly(data.cardNumber).slice(-4),
    });
    addressStore.set(shipping);
    cart.clear();
    promoStore.set(null);
    navigate(`/orders/${number}`, { replace: true });
  };

  return (
    <>
      <title>Checkout | FakeShop</title>
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Checkout</h1>
      <CheckoutSteps />
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]"
      >
        <div className="space-y-6">
          <CheckoutAddress
            register={register}
            errors={errors}
            signedIn={session !== null}
          />
          <CheckoutDelivery
            register={register}
            lines={lines}
            promoCode={promoCode}
          />
          <CheckoutPayment
            register={register}
            errors={errors}
            setValue={setValue}
          />
        </div>

        <aside
          aria-label="Order summary"
          className="card space-y-5 p-5 lg:sticky lg:top-32"
        >
          <h2 className="text-lg font-bold">Order summary</h2>
          <ul className="max-h-72 space-y-3 overflow-y-auto pt-2 pr-2">
            {lines.map((line) => (
              <li key={line.id} className="flex items-center gap-3 text-sm">
                <span className="image-tile relative size-14 shrink-0 rounded-lg">
                  <img
                    src={line.thumbnail}
                    alt=""
                    className="size-full object-contain p-1"
                  />
                  <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-zinc-700 text-[11px] font-bold text-white">
                    {line.quantity}
                  </span>
                </span>
                <span className="line-clamp-2 flex-1">{line.title}</span>
                <span className="font-medium">
                  {formatPrice(line.price * line.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <OrderSummary
            totals={totals}
            promoCode={promoCode}
            shippingLabel={`${DELIVERY_METHODS[delivery].label} delivery`}
          />
          <button
            type="submit"
            className="btn-primary w-full"
            disabled={isSubmitting}
          >
            <LuLock className="size-4" aria-hidden="true" />
            Place order · {formatPrice(totals.total)}
          </button>
          <Link to="/cart" className="link block text-center text-sm">
            Back to cart
          </Link>
        </aside>
      </form>
    </>
  );
}

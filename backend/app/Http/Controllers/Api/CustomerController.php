<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $customers = $workspace->customers()->latest()->get();

        return response()->json($customers);
    }

    public function store(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $validated = $request->validate([
            'kundennummer' => ['required', 'string', 'max:20'],
            'name' => ['required', 'string', 'max:255'],
            'contact' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'hourly_rate' => ['required', 'numeric', 'min:0'],
            'tiered_rates' => ['nullable', 'array'],
            'tiered_rates.*.label' => ['required_with:tiered_rates', 'string', 'max:100'],
            'tiered_rates.*.rate' => ['required_with:tiered_rates', 'numeric', 'min:0'],
        ]);

        $customer = $workspace->customers()->create($validated);

        return response()->json($customer, 201);
    }

    public function show(Request $request, Customer $customer)
    {
        $this->authorizeCustomer($request, $customer);

        return response()->json($customer);
    }

    public function update(Request $request, Customer $customer)
    {
        $this->authorizeCustomer($request, $customer);

        $validated = $request->validate([
            'kundennummer' => ['sometimes', 'string', 'max:20'],
            'name' => ['sometimes', 'string', 'max:255'],
            'contact' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'hourly_rate' => ['sometimes', 'numeric', 'min:0'],
            'tiered_rates' => ['nullable', 'array'],
            'tiered_rates.*.label' => ['required_with:tiered_rates', 'string', 'max:100'],
            'tiered_rates.*.rate' => ['required_with:tiered_rates', 'numeric', 'min:0'],
        ]);

        $customer->update($validated);

        return response()->json($customer);
    }

    public function destroy(Request $request, Customer $customer)
    {
        $this->authorizeCustomer($request, $customer);

        $customer->delete();

        return response()->json(['message' => 'Kunde gelöscht.']);
    }

    private function authorizeCustomer(Request $request, Customer $customer): void
    {
        abort_unless($customer->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}

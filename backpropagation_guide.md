---
title: "The Ultimate Guide to Backpropagation: The Blame Game"
date: "2026-05-12"
topic: "Deep Learning / Neural Networks"
---

# Backpropagation: The "Blame Game"

If you try to memorize backpropagation as a wall of calculus, you will forget it. Instead, think of it as the **Blame Game**. 

When a neural network makes a prediction, it is often wrong. Backpropagation is the process of working backwards from that mistake to ask: *"Who is to blame for this error, and how much should they change their behavior next time?"*

---

## 1. The Setup (A Simple Network)

To understand the formulas, we need a simple mental model: a 1-hidden-layer network.
* **Input:** $x$
* **Weight 1:** $w_1$ (connects input to hidden layer)
* **Hidden Node:** $h = w_1 \cdot x$
* **Activation:** $a = \sigma(h)$ (e.g., Sigmoid or ReLU)
* **Weight 2:** $w_2$ (connects hidden layer to output)
* **Output Node:** $y_{pred} = w_2 \cdot a$

### The Forward Pass Graph
```mermaid
graph LR
    X((Input: x)) -- w1 --> H((Sum: h))
    H -- "Activation: σ(h)" --> A((Active: a))
    A -- w2 --> Y((Output: y_pred))
    
    style X fill:#f9f,stroke:#333,stroke-width:2px
    style Y fill:#bbf,stroke:#333,stroke-width:2px
```

---

## 2. The Error (Loss Function)

Before we can assign blame, we need to know how badly we failed. We compare our prediction ($y_{pred}$) to the actual truth ($y_{true}$) using a Loss Function ($L$).

**Mean Squared Error (MSE) Formula:**
$$ L = \frac{1}{2} (y_{pred} - y_{true})^2 $$

*Note: The $\frac{1}{2}$ is just a neat math trick so that when we take the derivative, the $2$ drops down and cancels it out.*

---

## 3. The Backward Pass (Assigning Blame)

We want to know how much to change $w_1$ and $w_2$ to make the Loss ($L$) smaller. In calculus, "how much does $A$ change when I tweak $B$" is a derivative: $\frac{\partial A}{\partial B}$.

We want to find: $\frac{\partial L}{\partial w_2}$ and $\frac{\partial L}{\partial w_1}$.

Because the network is a chain of steps, we must use the **Chain Rule**. 
*Intuition: If a gear turns a wheel, and the wheel turns a belt, the effect of the gear on the belt is the gear's effect on the wheel MULTIPLIED by the wheel's effect on the belt.*

### Step 3a: Blaming the Last Weight ($w_2$)

To find out how much $w_2$ is to blame for the Loss, we trace the path backwards from $L$ to $w_2$.

**The Path:** $L \leftarrow y_{pred} \leftarrow w_2$

**The Chain Rule Formula:**
$$ \frac{\partial L}{\partial w_2} = \frac{\partial L}{\partial y_{pred}} \cdot \frac{\partial y_{pred}}{\partial w_2} $$

Let's break down the pieces:
1. **The Error Signal:** $\frac{\partial L}{\partial y_{pred}} = (y_{pred} - y_{true})$
   *(How bad was the final output?)*
2. **The Local Contribution:** $\frac{\partial y_{pred}}{\partial w_2} = a$
   *(Since $y_{pred} = w_2 \cdot a$, the derivative with respect to $w_2$ is just $a$. It means $w_2$'s impact depends on how loud the hidden node $a$ was shouting.)*

**Final Equation for $w_2$:**
$$ \frac{\partial L}{\partial w_2} = (y_{pred} - y_{true}) \cdot a $$

---

### Step 3b: Blaming the First Weight ($w_1$)

This is where people get confused. To blame $w_1$, we have to trace the error all the way back through the network.

**The Path:** $L \leftarrow y_{pred} \leftarrow a \leftarrow h \leftarrow w_1$

**The Chain Rule Formula:**
$$ \frac{\partial L}{\partial w_1} = \frac{\partial L}{\partial y_{pred}} \cdot \frac{\partial y_{pred}}{\partial a} \cdot \frac{\partial a}{\partial h} \cdot \frac{\partial h}{\partial w_1} $$

If you look closely, this is just a relay race passing the "blame baton" backwards:
1. **Final Error:** $\frac{\partial L}{\partial y_{pred}} = (y_{pred} - y_{true})$
2. **Pushback from $w_2$:** $\frac{\partial y_{pred}}{\partial a} = w_2$ *(If $w_2$ was large, it amplifies the blame passed backwards!)*
3. **Through the Activation:** $\frac{\partial a}{\partial h} = \sigma'(h)$ *(The derivative of the activation function).*
4. **The Input:** $\frac{\partial h}{\partial w_1} = x$ *(Because $h = w_1 \cdot x$, the blame heavily depends on what the original input was).*

**Final Equation for $w_1$:**
$$ \frac{\partial L}{\partial w_1} = \underbrace{(y_{pred} - y_{true}) \cdot w_2 \cdot \sigma'(h)}_{\text{The "Blame Baton" passed back}} \cdot \underbrace{x}_{\text{Local input}} $$

### The Backward Flow Graph
This diagram shows exactly how the chain rule multiplies the gradients as they flow backward.

```mermaid
graph RL
    L((Loss: L)) -- "∂L/∂y = (y_pred - y_true)" --> Y((Output: y_pred))
    Y -- "∂y/∂w2 = a" --> W2[Gradient of w2]
    Y -- "∂y/∂a = w2" --> A((Active: a))
    A -- "∂a/∂h = σ'(h)" --> H((Sum: h))
    H -- "∂h/∂w1 = x" --> W1[Gradient of w1]
    
    style L fill:#f96,stroke:#333,stroke-width:2px
    style W2 fill:#ff9,stroke:#333,stroke-width:2px
    style W1 fill:#ff9,stroke:#333,stroke-width:2px
```

---

## 4. The Weight Update (Gradient Descent)

Now we know exactly how much each weight contributed to the mistake (the gradients). The final step is to **update** the weights. 

We take a small step in the *opposite* direction of the gradient (because we want the loss to go down, not up). The size of this step is controlled by the Learning Rate ($\eta$).

**The Update Formulas:**
$$ w_2^{(new)} = w_2^{(old)} - \eta \cdot \frac{\partial L}{\partial w_2} $$

$$ w_1^{(new)} = w_1^{(old)} - \eta \cdot \frac{\partial L}{\partial w_1} $$

## Summary To Memorize
Whenever you look at backpropagation, remember the Universal Gradient Rule:
**Gradient of a Weight = (Blame Passed Back from Ahead) $\times$ (Local Input to that Weight)**

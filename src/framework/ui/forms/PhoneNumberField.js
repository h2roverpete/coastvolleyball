import React, {useEffect, useState} from 'react';
import {AsYouType, parsePhoneNumberFromString} from 'libphonenumber-js';
import {Form} from "react-bootstrap";
import {useFormData} from "../editor/FormEditor";

export default function PhoneNumberField({defaultCountry = 'US', name, id, size, value}) {

  const formatter = new AsYouType(defaultCountry);
  const formData = useFormData();

  const [formattedValue, setFormattedValue] = useState(null);
  const [isValid, setIsValid] = useState(null);

  useEffect(() => {
    if (value && !formattedValue) {
      // set initial value in US format, no country code
      const parsed = parsePhoneNumberFromString(value, defaultCountry);
      setFormattedValue(parsed?.formatNational());
    }
  }, [value]);

  const handleChange = (e) => {
    const rawInput = e.target.value;

    // set formatted value in text field
    formatter.reset();
    setFormattedValue(formatter.input(rawInput));

    const parsed = parsePhoneNumberFromString(rawInput, defaultCountry);
    const valid = parsed && parsed.isValid();
    setIsValid(valid);
    if (valid) {
      // set valid E.164 number in form data
      formData.onDataChanged({name: name, value: parsed.number});
    } else {
      // clear value in form data
      formData.onDataChanged({name: name, value: ''});
    }
  };

  return <Form.Control
    id={id}
    name={name}
    size={size}
    isInvalid={isValid === false}
    isValid={isValid}
    type="tel"
    value={formattedValue || ''}
    onChange={handleChange}
  />;
}

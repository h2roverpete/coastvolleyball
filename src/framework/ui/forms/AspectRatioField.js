import {Form} from "react-bootstrap";

export const aspectRatios = [
  {
    value: '16/9',
    label: '16x9 landscape',
  },
  {
    value: '4/3',
    label: '4x3 landscape',
  },
  {
    value: '3/2',
    label: '3x2 landscape',
  },
  {
    value: '9/16',
    label: '16x9 portrait',
  },
  {
    value: '3/4',
    label: '4x3 portrait',
  },
  {
    value: '2/3',
    label: '3x2 portrait',
  },
  {
    value: '1/1',
    label: 'square',
  }
]

export default function AspectRatioField(props) {
  return <Form.Select {...props} >
    <option value={''}>(select)</option>
    {aspectRatios?.map((item) => (
      <option key={item.value} value={item.value}>{item.label}</option>
    ))}
  </Form.Select>
}
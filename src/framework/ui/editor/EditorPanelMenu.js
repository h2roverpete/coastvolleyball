import {BsThreeDotsVertical} from "react-icons/bs";
import React from "react";
import {Dropdown} from "react-bootstrap";

/**
 * @typedef MenuItem
 *
 * @property {String} label
 * @property {function()} action
 */

/**
 * Display a dropdown menu in an EditorPanel
 *
 * @param {[MenuItem]} menuItems
 * @returns {Element}
 * @constructor
 */
export default function EditorPanelMenu({menuItems}) {

  return <>{menuItems &&
    <Dropdown className="Editor EditorPanelMenu">
      <Dropdown.Toggle as={'div'}>
        <BsThreeDotsVertical/>
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {menuItems.map((menuItem) =>
          <Dropdown.Item
            key={menuItem.label}
            onClick={menuItem.action}
          >
            {menuItem.label}
          </Dropdown.Item>
        )}
      </Dropdown.Menu>
    </Dropdown>
  }</>;
}